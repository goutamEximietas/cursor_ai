'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add aliases in skills
    await queryInterface.addColumn('Skills', 'aliases', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove aliases in skills
    await queryInterface.removeColumn('Skills', 'aliases');
  },
};
