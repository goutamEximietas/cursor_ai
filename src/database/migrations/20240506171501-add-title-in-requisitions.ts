'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add designation column
    await queryInterface.addColumn('Requisitions', 'title', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: '',
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove designation column
    await queryInterface.removeColumn('Requisitions', 'title');
  },
};
