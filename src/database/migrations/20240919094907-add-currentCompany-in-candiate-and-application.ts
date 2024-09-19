/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add  currentCompany columns in candidates and applications
    await queryInterface.addColumn('Candidates', 'currentCompany', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'currentCompany', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove currentCompany columns in candidates and applications
    await queryInterface.removeColumn('Candidates', 'currentCompany');
    await queryInterface.removeColumn('Applications', 'currentCompany');
  },
};
